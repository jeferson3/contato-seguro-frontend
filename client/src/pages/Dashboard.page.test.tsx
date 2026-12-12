// @vitest-environment jsdom

import { cleanup, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';

import { renderPage } from '../test/page-test-utils';
import { Dashboard } from './Dashboard.page';

afterEach(cleanup);

it('exibe as boas-vindas e identifica os dados como fictícios', () => {
    renderPage(<Dashboard />);

    expect(screen.getByRole('heading', { name: 'Bem-vindo(a) ao Contato Seguro Slim!' })).toBeTruthy();
    const notice = screen.getByRole('alert');
    expect(notice.textContent).toContain('Aviso sobre os dados de exemplo');
    expect(notice.textContent).toContain('informações são fictícios');
});
