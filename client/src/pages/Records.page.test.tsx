// @vitest-environment jsdom

import type { Record } from '@domain/record/record.type';
import { cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

import { apiData, chooseOption, openDialog, renderPage } from '../test/page-test-utils';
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
function mockRecordsApi(handle: (url: string, method: string) => Response | undefined) {
    const fetchMock = vi.fn<typeof fetch>(async (input, init) => {
        const url = String(input);
        const method = init?.method ?? 'get';
        const result = handle(url, method);
        if (result)
            return result;
        if (method === 'get' && url.endsWith('/companies'))
            return apiData({ companies: [company] });
        if (method === 'get' && url.endsWith('/records'))
            return apiData({ records: [record] });

        throw new Error(`Requisição inesperada no teste: ${method} ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);
    renderPage(<Records />);
    return fetchMock;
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
    const row = (await screen.findByText(record.title)).closest('tr');
    expect(row?.textContent).toContain('Aguardando investigação');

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

it('abre o modal de Envolvidos do relato selecionado', { timeout: 25000 }, async () => {
    const fetchMock = mockRecordsApi((url, method) => {
        if (method === 'get' && url.endsWith('/records/10/involvements'))
            return apiData({ involvements: [], is_anonymous: true });
        if (method === 'get' && url.endsWith('/people'))
            return apiData({ people: [] });
    });

    const modal = await openDialog('Envolvidos');
    expect(modal.getByText(`Envolvidos — Relato #${record.id}: ${record.title}`)).toBeTruthy();
    expect(await modal.findByText('Anônimo')).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledWith(
        expect.stringMatching(/\/records\/10\/involvements$/),
        expect.objectContaining({ method: 'get' }),
    );
});
