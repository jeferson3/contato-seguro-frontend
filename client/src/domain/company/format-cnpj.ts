export function formatCnpj(value: string) {
    const groups = [value.slice(0, 2), value.slice(2, 5), value.slice(5, 8)];
    const prefix = groups.filter(Boolean).join('.');
    const branch = value.slice(8, 12);
    const checkDigits = value.slice(12, 14);

    return prefix + (branch ? `/${branch}` : '') + (checkDigits ? `-${checkDigits}` : '');
}
