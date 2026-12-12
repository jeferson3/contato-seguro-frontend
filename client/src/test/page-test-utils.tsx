import type { ReactNode } from 'react';

import { App, ConfigProvider } from 'antd';

import { fireEvent, render, screen, within } from '@testing-library/react';

import '@ant-design/v5-patch-for-react-19';

export function renderPage(page: ReactNode) {
    return render(
        <ConfigProvider virtual={false} theme={{ token: { motion: false } }}>
            <App>{page}</App>
        </ConfigProvider>,
    );
}

export function apiData(data?: unknown) {
    return Response.json({ statusCode: 200, data });
}

export function apiError(statusCode: number, description: string) {
    return Response.json({ statusCode, error: { type: 'Error', description } }, { status: statusCode });
}

export async function openDialog(action: string) {
    fireEvent.click(await screen.findByRole('button', { name: action }));
    return within(await screen.findByRole('dialog'));
}

export async function chooseOption(dialog: ReturnType<typeof within>, field: string, option: string) {
    fireEvent.mouseDown(dialog.getByRole('combobox', { name: field }));
    fireEvent.click(await screen.findByRole('option', { name: option }));
}
