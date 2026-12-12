// @vitest-environment jsdom

import type { Record } from '@domain/record/record.type';
import { cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

import { apiData, apiError, chooseOption, renderPage } from '../../../test/page-test-utils';
import { InvolvementsModal } from './InvolvementsModal';

afterEach(cleanup);

const record: Record.Model = {
    id: 10,
    title: 'Relato de exemplo',
    description: 'Descrição do relato',
    status: 'awaiting_investigation',
    company_id: 1,
    created_at: '2026-06-10',
    updated_at: '2026-06-10',
    deleted_at: null,
};
const ana = { id: 5, name: 'Ana Lima', cpf: '01234567890' };
const witness = { id: 8, person_id: 6, person: { id: 6, name: 'Rui Costa' }, type: 'witness' };
const whistleblower = { id: 9, person_id: ana.id, person: ana, type: 'whistleblower' };

function mockInvolvementsApi(handle: (url: string, method: string) => Response | undefined) {
    const fetchMock = vi.fn<typeof fetch>(async (input, init) => {
        const url = String(input);
        const method = init?.method ?? 'get';
        if (method === 'get' && url.endsWith('/people'))
            return apiData({ people: [ana] });

        const result = handle(url, method);
        if (result)
            return result;

        throw new Error(`Requisição inesperada no teste: ${method} ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);
    renderPage(<InvolvementsModal record={record} onClose={vi.fn()} />);
    return fetchMock;
}

async function addWhistleblower(modal: ReturnType<typeof within>) {
    fireEvent.click(modal.getByText('Adicionar', { selector: 'button span' }));
    await chooseOption(modal, 'Pessoa', 'Ana Lima — 01234567890');
    await chooseOption(modal, 'Tipo de envolvimento', 'Relatante');
    fireEvent.click(modal.getByText('Salvar vínculo', { selector: 'button span' }));
}

async function removeWhistleblower(modal: ReturnType<typeof within>) {
    const cell = modal.getByText('Ana Lima', { selector: 'td' });
    const row = cell.closest('tr')!;
    expect(within(row).getByText('Relatante')).toBeTruthy();
    fireEvent.click(within(row).getByText('Remover'));
    const confirmation = await screen.findByRole('tooltip');
    fireEvent.click(within(confirmation).getByText('Remover'));
}

function expectWhistleblowerPost(fetchMock: ReturnType<typeof mockInvolvementsApi>) {
    expect(fetchMock).toHaveBeenCalledWith(expect.stringMatching(/\/records\/10\/involvements$/), expect.objectContaining({
        method: 'post',
        body: JSON.stringify({ person_id: ana.id, type: 'whistleblower' }),
    }));
}

it('atualiza o selo ao adicionar um relatante e ao remover o último relatante', { timeout: 25000 }, async () => {
    let involvements = [witness];
    const fetchMock = mockInvolvementsApi((url, method) => {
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

    const modal = within(screen.getByRole('dialog'));
    expect(await modal.findByText('Anônimo')).toBeTruthy();
    await addWhistleblower(modal);

    expect(await screen.findByText('Vínculo adicionado com sucesso.')).toBeTruthy();
    expect(await modal.findByText('Identificado')).toBeTruthy();
    expectWhistleblowerPost(fetchMock);
    await removeWhistleblower(modal);

    expect(await screen.findByText('Vínculo removido com sucesso.')).toBeTruthy();
    expect(await modal.findByText('Anônimo')).toBeTruthy();
    expect(modal.getByText('Rui Costa', { selector: 'td' }).closest('tr')?.textContent?.includes('Testemunha')).toBeTruthy();
    expect(modal.queryByText('Ana Lima', { selector: 'td' })).toBeNull();
    expect(fetchMock).toHaveBeenCalledWith(expect.stringMatching(/\/records\/10\/involvements\/9$/), expect.objectContaining({
        method: 'delete',
    }));
});

it('mostra erro 409 e recarrega o vínculo registrado por outra sessão', { timeout: 25000 }, async () => {
    let alreadyLinked = false;
    const fetchMock = mockInvolvementsApi((url, method) => {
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

    const modal = within(screen.getByRole('dialog'));
    expect(await modal.findByText('Anônimo')).toBeTruthy();
    await addWhistleblower(modal);

    expect(await screen.findByText('Pessoa já vinculada ao relato.')).toBeTruthy();
    expect(await modal.findByText('Identificado')).toBeTruthy();
    expect(modal.getAllByText('Ana Lima', { selector: 'td' })).toHaveLength(1);
    expect(modal.getByText('Salvar vínculo', { selector: 'button span' }).closest('button')?.disabled).toBe(true);
    expectWhistleblowerPost(fetchMock);
});

it('mostra erro 500 ao tentar recriar um vínculo removido e preserva a lista e o selo', { timeout: 25000 }, async () => {
    let removed = false;
    const fetchMock = mockInvolvementsApi((url, method) => {
        if (url.endsWith('/involvements') && method === 'get')
            return apiData({ involvements: removed ? [witness] : [witness, whistleblower], is_anonymous: removed });
        if (url.endsWith('/involvements/9') && method === 'delete') {
            removed = true;
            return apiData();
        }
        if (url.endsWith('/involvements') && method === 'post' && removed)
            return apiError(500, 'Não foi possível recriar o vínculo removido.');
    });

    const modal = within(screen.getByRole('dialog'));
    expect(await modal.findByText('Identificado')).toBeTruthy();
    await removeWhistleblower(modal);
    expect(await modal.findByText('Anônimo')).toBeTruthy();

    await addWhistleblower(modal);
    expect(await screen.findByText('Não foi possível recriar o vínculo removido.')).toBeTruthy();
    expect(modal.getByText('Anônimo')).toBeTruthy();
    expect(modal.getByText('Rui Costa', { selector: 'td' }).closest('tr')?.textContent?.includes('Testemunha')).toBeTruthy();
    expect(modal.queryByText('Ana Lima', { selector: 'td' })).toBeNull();
    expect(screen.queryByText('Vínculo adicionado com sucesso.')).toBeNull();
    expectWhistleblowerPost(fetchMock);
});
