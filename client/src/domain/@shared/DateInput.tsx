import { Input, type InputProps } from 'antd';

type Props = Omit<InputProps, 'onChange' | 'value'> & {
    value?: string;
    maxYear?: number;
    onChange?: (value: string) => void;
};

export function DateInput({ value = '', maxYear, onChange, ...props }: Props) {
    const exceedsMaxYear = maxYear !== undefined && value.length === 10 && Number(value.slice(-4)) > maxYear;

    return (
        <Input
            {...props}
            value={value}
            status={exceedsMaxYear ? 'error' : props.status}
            inputMode="numeric"
            placeholder="DD/MM/AAAA"
            onChange={event => {
                const digits = event.target.value.replace(/\D/g, '').slice(0, 8);
                onChange?.([digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean).join('/'));
            }}
        />
    );
}
