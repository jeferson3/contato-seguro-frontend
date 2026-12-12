// @vitest-environment jsdom

import type { Record } from '@domain/record/record.type';
import { cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

import { apiData, apiError, chooseOption, openDialog, renderPage } from '../test/page-test-utils';
import { Records } from './Records.page';

vi.mock('@domain/@shared/sleep', () => ({ sleep: async () => {} }));

afterEach(cleanup);

const company = { id: 1, name: 'Empresa Exemplo' };
const record: Record.Model = {
    id: 10,
    title: 'Relato de exemplo',
    description: 'Descrição do relato',
    status: 'awaiting_investigation',
    company_id: company.id,
    created_at: '2026-06-10',
    updated_at: '2026-06-10',
    deleted_at: null,
};
const ana = { id: 5, name: 'Ana Lima', cpf: '01234567890' };
const witness = { id: 8, person_id: 6, person: { id: 6, name: 'Rui Costa' }, type: 'witness' };
const whistleblower = { id: 9, person_id: ana.id, person: ana, type: 'whistleblower' };

function mockRecordsApi(handle: (url: string, method: string) => Response | undefined) {
    const fetchMock = vi.fn<typeof fetch>(async (input, init) => {
        const url = String(input);
        const method = init?.method ?? 'get';
        const result = handle(url, method);
        if (result)
            return result;
        if (method === 'get' && url.endsWith('/companies'))
            return apiData({ companies: [company] });
        if (method === 'get' && url.endsWith('/people'))
            return apiData({ people: [ana] });
        if (method === 'get' && url.endsWith('/records'))
            return apiData({ records: [record] });

        throw new Error(`Requisição inesperada no teste: ${method} ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);
    renderPage(<Records />);
    return fetchMock;
}

async function addWhistleblower(modal: ReturnType<typeof within>) {
    fireEvent.click(await modal.findByRole('button', { name: 'Adicionar' }));
    await chooseOption(modal, 'Pessoa', 'Ana Lima — 01234567890');
    await chooseOption(modal, 'Tipo de envolvimento', 'Relatante');
    fireEvent.click(modal.getByRole('button', { name: 'Salvar vínculo' }));
}

async function removeWhistleblower(modal: ReturnType<typeof within>) {
    const row = await modal.findByRole('row', { name: /Ana Lima.*Relatante/ });
    fireEvent.click(within(row).getByRole('button', { name: 'Remover' }));
    const confirmation = await screen.findByRole('tooltip');
    fireEvent.click(within(confirmation).getByRole('button', { name: 'Remover' }));
}

function expectWhistleblowerPost(fetchMock: ReturnType<typeof mockRecordsApi>) {
    expect(fetchMock).toHaveBeenCalledWith(expect.stringMatching(/\/records\/10\/involvements$/), expect.objectContaining({
        method: 'post',
        body: JSON.stringify({ person_id: ana.id, type: 'whistleblower' }),
    }));
}

it('cadastra, edita e exclui um relato e mostra o status na tabela', { timeout: 25000 }, async () => {
    let records: Record.Model[] = [];
    const updated = { ...record, title: 'Relato atualizado' };
    const fetchMock = mockRecordsApi((url, method) => {
        if (url.endsWith('/records') && method === 'get')
            return apiData({ records });
        if (url.endsWith('/records') && method === 'post') {
            records = [record];
            return apiData({ record });
        }
        if (url.endsWith('/records/10') && method === 'put') {
            records = [updated];
            return apiData({ record: updated });
        }
        if (url.endsWith('/records/10') && method === 'delete') {
            records = [];
            return apiData();
        }
    });
    const create = await openDialog('Cadastrar');
    fireEvent.change(create.getByLabelText('Título'), { target: { value: record.title } });
    fireEvent.change(create.getByLabelText('Descrição'), { target: { value: record.description } });
    await chooseOption(create, 'Status', 'Aguardando investigação');
    await chooseOption(create, 'Empresa', company.name);
    fireEvent.click(create.getByRole('button', { name: 'Cadastrar' }));
    expect(await screen.findByText('Relato cadastrado com sucesso.')).toBeTruthy();
    expect(await screen.findByRole('row', { name: /Relato de exemplo.*Aguardando investigação/ })).toBeTruthy();

    fireEvent.click(await screen.findByTitle('Editar'));
    const edit = within(await screen.findByRole('dialog'));
    fireEvent.change(edit.getByLabelText('Título'), { target: { value: updated.title } });
    fireEvent.click(edit.getByRole('button', { name: 'Confirmar' }));
    expect(await screen.findByText('Relato atualizado com sucesso.')).toBeTruthy();
    expect(await screen.findByText(updated.title)).toBeTruthy();

    fireEvent.click(screen.getByTitle('Excluir'));
    expect(fetchMock).not.toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ method: 'delete' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Sim' }));
    expect(await screen.findByText('Relato excluído com sucesso.')).toBeTruthy();
    expect(await screen.findByText('Não há dados')).toBeTruthy();
});

it('atualiza o selo ao adicionar um relatante e ao remover o último relatante', { timeout: 25000 }, async () => {
    let involvements = [witness];
    const fetchMock = mockRecordsApi((url, method) => {
        if (url.endsWith('/involvements') && method === 'get')
            return apiData({ involvements, is_anonymous: involvements.length === 1 });
        if (url.endsWith('/involvements') && method === 'post') {
            involvements = [witness, whistleblower];
            return apiData({ involvement: whistleblower });
        }
        if (url.endsWith('/involvements/9') && method === 'delete') {
            involvements = [witness];
            return apiData();
        }
    });

    const modal = await openDialog('Envolvidos');
    expect(await modal.findByText('Anônimo')).toBeTruthy();
    await addWhistleblower(modal);

    expect(await screen.findByText('Vínculo adicionado com sucesso.')).toBeTruthy();
    expect(await modal.findByText('Identificado')).toBeTruthy();
    expectWhistleblowerPost(fetchMock);
    await removeWhistleblower(modal);

    expect(await screen.findByText('Vínculo removido com sucesso.')).toBeTruthy();
    expect(await modal.findByText('Anônimo')).toBeTruthy();
    expect(modal.getByRole('row', { name: /Rui Costa.*Testemunha/ })).toBeTruthy();
    expect(modal.queryByRole('row', { name: /Ana Lima/ })).toBeNull();
    expect(fetchMock).toHaveBeenCalledWith(expect.stringMatching(/\/records\/10\/involvements\/9$/), expect.objectContaining({
        method: 'delete',
    }));
});

it('mostra erro 409 e recarrega o vínculo registrado por outra sessão', { timeout: 25000 }, async () => {
    let alreadyLinked = false;
    const fetchMock = mockRecordsApi((url, method) => {
        if (url.endsWith('/involvements') && method === 'get') {
            return apiData({
                involvements: alreadyLinked ? [whistleblower] : [],
                is_anonymous: !alreadyLinked,
            });
        }
        if (url.endsWith('/involvements') && method === 'post') {
            alreadyLinked = true;
            return apiError(409, 'Pessoa já vinculada ao relato.');
        }
    });

    const modal = await openDialog('Envolvidos');
    expect(await modal.findByText('Anônimo')).toBeTruthy();
    await addWhistleblower(modal);

    expect(await screen.findByText('Pessoa já vinculada ao relato.')).toBeTruthy();
    expect(await modal.findByText('Identificado')).toBeTruthy();
    expect(modal.getAllByRole('row', { name: /Ana Lima.*Relatante/ })).toHaveLength(1);
    expect((modal.getByRole('button', { name: 'Salvar vínculo' }) as HTMLButtonElement).disabled).toBe(true);
    expectWhistleblowerPost(fetchMock);
});

it('mostra erro 500 ao tentar recriar um vínculo removido e preserva a lista e o selo', { timeout: 25000 }, async () => {
    let removed = false;
    const fetchMock = mockRecordsApi((url, method) => {
        if (url.endsWith('/involvements') && method === 'get')
            return apiData({ involvements: removed ? [witness] : [witness, whistleblower], is_anonymous: removed });
        if (url.endsWith('/involvements/9') && method === 'delete') {
            removed = true;
            return apiData();
        }
        if (url.endsWith('/involvements') && method === 'post' && removed)
            return apiError(500, 'Não foi possível recriar o vínculo removido.');
    });

    const modal = await openDialog('Envolvidos');
    expect(await modal.findByText('Identificado')).toBeTruthy();
    await removeWhistleblower(modal);
    expect(await modal.findByText('Anônimo')).toBeTruthy();

    await addWhistleblower(modal);
    expect(await screen.findByText('Não foi possível recriar o vínculo removido.')).toBeTruthy();
    expect(modal.getByText('Anônimo')).toBeTruthy();
    expect(modal.getByRole('row', { name: /Rui Costa.*Testemunha/ })).toBeTruthy();
    expect(modal.queryByRole('row', { name: /Ana Lima/ })).toBeNull();
    expect(screen.queryByText('Vínculo adicionado com sucesso.')).toBeNull();
    expectWhistleblowerPost(fetchMock);
});
