// @vitest-environment jsdom

import { cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

import { apiData, apiError, openDialog, renderPage } from '../test/page-test-utils';
import { Companies } from './Companies.page';

vi.mock('@domain/@shared/sleep', () => ({ sleep: async () => {} }));

afterEach(cleanup);

const company = {
    id: 1,
    name: 'Empresa Exemplo',
    cnpj: '01234567000199',
    email: 'empresa@example.com',
};

it('cadastra e edita com CNPJ formatado e envia somente os dígitos', async () => {
    const updated = { ...company, cnpj: '02345678000199' };
    const fetch = vi.fn<typeof globalThis.fetch>()
        .mockResolvedValueOnce(apiData({ companies: [] }))
        .mockResolvedValueOnce(apiData({ company }))
        .mockResolvedValueOnce(apiData({ companies: [company] }))
        .mockResolvedValueOnce(apiData({ company: updated }))
        .mockResolvedValueOnce(apiData({ companies: [updated] }));
    vi.stubGlobal('fetch', fetch);
    renderPage(<Companies />);
    const create = await openDialog('Cadastrar');

    fireEvent.change(create.getByLabelText('Nome'), { target: { value: company.name } });
    fireEvent.change(create.getByLabelText('CNPJ'), { target: { value: company.cnpj } });
    fireEvent.change(create.getByLabelText('E-mail'), { target: { value: company.email } });
    expect(create.getByDisplayValue('01.234.567/0001-99')).toBeTruthy();
    fireEvent.click(create.getByRole('button', { name: 'Cadastrar' }));

    expect(await screen.findByText('Empresa cadastrada com sucesso.')).toBeTruthy();
    expect(await screen.findByText('01.234.567/0001-99')).toBeTruthy();
    fireEvent.click(await screen.findByTitle('Editar'));
    const edit = within(await screen.findByRole('dialog'));
    expect(edit.getByDisplayValue('01.234.567/0001-99')).toBeTruthy();
    fireEvent.change(edit.getByLabelText('CNPJ'), { target: { value: '02.345.678/0001-99' } });
    fireEvent.click(edit.getByRole('button', { name: 'Confirmar' }));

    expect(await screen.findByText('Empresa atualizada com sucesso.')).toBeTruthy();
    expect(await screen.findByText('02.345.678/0001-99')).toBeTruthy();
    for (const [position, url, method, cnpj] of [
        [2, /\/companies$/, 'post', company.cnpj],
        [4, /\/companies\/1$/, 'put', updated.cnpj],
    ] as const) {
        expect(fetch).toHaveBeenNthCalledWith(position, expect.stringMatching(url), expect.objectContaining({
            method,
            body: JSON.stringify({ name: company.name, cnpj, email: company.email }),
        }));
    }
});

it('mantém a empresa após falha na exclusão e atualiza a tabela quando a tentativa seguinte funciona', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>()
        .mockResolvedValueOnce(apiData({ companies: [company] }))
        .mockResolvedValueOnce(apiError(500, 'Falha ao excluir empresa.'))
        .mockResolvedValueOnce(apiData())
        .mockResolvedValueOnce(apiData({ companies: [] }));
    vi.stubGlobal('fetch', fetch);
    renderPage(<Companies />);
    fireEvent.click(await screen.findByTitle('Excluir'));
    expect(fetch).toHaveBeenCalledTimes(1);

    fireEvent.click(await screen.findByRole('button', { name: 'Sim' }));
    expect(await screen.findByText('Falha ao excluir empresa.')).toBeTruthy();
    expect(screen.getByText(company.name)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Sim' }));
    expect(await screen.findByText('Empresa excluída com sucesso.')).toBeTruthy();
    expect(await screen.findByText('Não há dados')).toBeTruthy();
    expect(fetch).toHaveBeenNthCalledWith(3, expect.stringMatching(/\/companies\/1$/), expect.objectContaining({ method: 'delete' }));
});
