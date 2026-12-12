// @vitest-environment jsdom

import { App as AntdApp, ConfigProvider } from 'antd';

import type { Person } from '@domain/person/people.type';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { People } from './People.page';

import '@ant-design/v5-patch-for-react-19';

const ana: Person.Model = {
    id: 1,
    name: 'Ana Lima',
    cpf: '01234567890',
    email: 'ana@example.com',
    birth_date: '1990-03-15',
    created_at: '2026-06-10',
    updated_at: null,
    deleted_at: null,
};

function response(data: unknown) {
    return new Response(JSON.stringify(data));
}

function success(data?: unknown) {
    return response({ statusCode: 200, data });
}

function conflict() {
    return response({
        statusCode: 409,
        error: { type: 'Conflict', description: 'CPF já cadastrado.' },
    });
}

function renderPeople() {
    render(
        <ConfigProvider theme={{ token: { motion: false } }}>
            <AntdApp>
                <People />
            </AntdApp>
        </ConfigProvider>,
    );
}

async function openForm(action = 'Cadastrar') {
    fireEvent.click(await screen.findByRole('button', { name: action }));
    return within(await screen.findByRole('dialog'));
}

function fillForm(form: ReturnType<typeof within>, birthDate = '15031990') {
    fireEvent.change(form.getByLabelText('Nome completo'), { target: { value: 'Ana Lima' } });
    fireEvent.change(form.getByLabelText('CPF'), { target: { value: '01234567890' } });
    fireEvent.change(form.getByLabelText('E-mail'), { target: { value: 'ana@example.com' } });
    fireEvent.change(form.getByLabelText('Data de nascimento'), { target: { value: birthDate } });
}

describe('Pessoas', () => {
    const fetchMock = vi.fn<typeof fetch>();

    beforeEach(() => {
        fetchMock.mockReset();
        vi.stubGlobal('fetch', fetchMock);
    });

    afterEach(() => {
        cleanup();
    });

    it('permite tentar novamente quando a consulta falha', async () => {
        fetchMock.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(success({ people: [ana] }));
        renderPeople();

        expect(await screen.findByText('Não foi possível consultar as pessoas.')).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: 'Tentar consultar pessoas novamente' }));

        expect(await screen.findByText('Ana Lima')).toBeTruthy();
        expect(screen.getByText('012.345.678-90')).toBeTruthy();
        expect(screen.getByText('15/03/1990')).toBeTruthy();
    });

    it('cadastra com máscaras na interface e envia CPF e data normalizados', async () => {
        fetchMock.mockResolvedValueOnce(success({ people: [] }))
            .mockResolvedValueOnce(success({ person: ana }))
            .mockResolvedValueOnce(success({ people: [ana] }));
        renderPeople();
        const form = await openForm();
        fillForm(form);

        expect(form.getByDisplayValue('012.345.678-90')).toBeTruthy();
        expect(form.getByDisplayValue('15/03/1990')).toBeTruthy();
        fireEvent.click(form.getByRole('button', { name: 'Cadastrar' }));

        expect(await screen.findByText('Pessoa cadastrada com sucesso.')).toBeTruthy();
        expect(await screen.findByText('012.345.678-90')).toBeTruthy();
        expect(fetchMock).toHaveBeenNthCalledWith(2, expect.stringMatching(/\/people$/), expect.objectContaining({
            method: 'post',
            body: JSON.stringify({
                name: 'Ana Lima',
                cpf: '01234567890',
                email: 'ana@example.com',
                birth_date: '1990-03-15',
            }),
        }));
    });

    it('bloqueia campo obrigatório vazio e ano de nascimento posterior ao atual', async () => {
        fetchMock.mockResolvedValueOnce(success({ people: [] }));
        renderPeople();
        const form = await openForm();
        expect((form.getByRole('button', { name: 'Cadastrar' }) as HTMLButtonElement).disabled).toBe(true);

        const currentYear = new Date().getFullYear();
        fillForm(form, `0101${currentYear + 1}`);
        fireEvent.click(form.getByRole('button', { name: 'Cadastrar' }));

        expect(await form.findByText(`O ano de nascimento deve ser ${currentYear} ou anterior.`)).toBeTruthy();
        expect(await screen.findByText('Confira os campos do formulário.')).toBeTruthy();
        expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('preserva os dados digitados quando a API retorna CPF duplicado', async () => {
        fetchMock.mockResolvedValueOnce(success({ people: [ana] })).mockResolvedValueOnce(conflict());
        renderPeople();
        const form = await openForm();
        fillForm(form);
        fireEvent.click(form.getByRole('button', { name: 'Cadastrar' }));

        expect(await screen.findByText('CPF já cadastrado.')).toBeTruthy();
        expect(form.getByDisplayValue('012.345.678-90')).toBeTruthy();
        expect(form.getByDisplayValue('15/03/1990')).toBeTruthy();
        expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    it('edita com valores preenchidos e atualiza a tabela após salvar', async () => {
        const updated = { ...ana, email: 'novo@example.com' };
        fetchMock.mockResolvedValueOnce(success({ people: [ana] }))
            .mockResolvedValueOnce(success({ person: updated }))
            .mockResolvedValueOnce(success({ people: [updated] }));
        renderPeople();
        const form = await openForm('Editar Ana Lima');

        expect(form.getByDisplayValue('012.345.678-90')).toBeTruthy();
        expect(form.getByDisplayValue('15/03/1990')).toBeTruthy();
        fireEvent.change(form.getByLabelText('E-mail'), { target: { value: updated.email } });
        fireEvent.click(form.getByRole('button', { name: 'Salvar' }));

        expect(await screen.findByText('Pessoa atualizada com sucesso.')).toBeTruthy();
        expect(await screen.findByText(updated.email)).toBeTruthy();
        expect(fetchMock).toHaveBeenNthCalledWith(2, expect.stringMatching(/\/people\/1$/), expect.objectContaining({
            method: 'put',
            body: JSON.stringify({
                name: ana.name,
                cpf: ana.cpf,
                email: updated.email,
                birth_date: ana.birth_date,
            }),
        }));
    });

    it('pede confirmação antes de excluir e recarrega a listagem após a exclusão', async () => {
        fetchMock.mockResolvedValueOnce(success({ people: [ana] }))
            .mockResolvedValueOnce(success())
            .mockResolvedValueOnce(success({ people: [] }));
        renderPeople();
        fireEvent.click(await screen.findByRole('button', { name: 'Excluir Ana Lima' }));
        expect(fetchMock).toHaveBeenCalledTimes(1);

        fireEvent.click(await screen.findByRole('button', { name: 'Excluir' }));
        expect(await screen.findByText('Pessoa excluída com sucesso.')).toBeTruthy();
        await waitFor(() => expect(screen.queryByText('Ana Lima', { exact: true })).toBeNull());
        expect(fetchMock).toHaveBeenNthCalledWith(2, expect.stringMatching(/\/people\/1$/), expect.objectContaining({ method: 'delete' }));
        expect(fetchMock).toHaveBeenNthCalledWith(3, expect.stringMatching(/\/people$/), expect.objectContaining({ method: 'get' }));
    });
});
