import { App, Form, Input, Modal } from 'antd';

import { DateInput } from '@domain/@shared/DateInput';
import dayjs from 'dayjs';

import { formatCpf } from './format-cpf';
import { usePeopleContext } from './People.context';
import type { Person } from './people.type';

function reverseDate(value: string, source: string, target: string) {
    return value.split(source).reverse().join(target);
}

const required = (message: string) => ({ required: true, message });

export function PersonModal() {
    const { selected: person, closeForm, saving, save } = usePeopleContext();
    const currentYear = new Date().getFullYear();
    const [form] = Form.useForm<Person.Fields>();
    const { notification } = App.useApp();
    const values = Form.useWatch([], form) as Partial<Person.Fields> | undefined;
    const complete = Boolean(values?.name?.trim() && values.cpf && values.email?.trim() && values.birth_date);

    return (
        <Modal
            open
            title={person ? 'Editar pessoa' : 'Cadastrar pessoa'}
            onOk={form.submit}
            onCancel={closeForm}
            okText={person ? 'Salvar' : 'Cadastrar'}
            cancelText="Cancelar"
            confirmLoading={saving}
            okButtonProps={{ disabled: !complete || saving }}
            cancelButtonProps={{ disabled: saving }}
            closable={!saving}
            keyboard={!saving}
            maskClosable={!saving}
        >
            <Form
                form={form}
                layout="vertical"
                name="person"
                autoComplete="off"
                disabled={saving}
                validateTrigger={['onBlur', 'onChange']}
                initialValues={person ? {
                    name: person.name,
                    cpf: formatCpf(person.cpf),
                    email: person.email,
                    birth_date: reverseDate(person.birth_date.slice(0, 10), '-', '/'),
                } : undefined}
                onFinish={save}
                onFinishFailed={({ errorFields }) => notification.error({
                    message: 'Confira os campos do formulário.',
                    description: errorFields[0]?.errors[0],
                })}
            >
                <Form.Item name="name" label="Nome completo" rules={[{ ...required('Informe o nome completo.'), whitespace: true }]}>
                    <Input />
                </Form.Item>
                <Form.Item name="cpf" label="CPF" normalize={formatCpf} rules={[
                    required('Informe o CPF.'),
                    { pattern: /^\d{3}\.\d{3}\.\d{3}-\d{2}$/, message: 'Informe um CPF com 11 dígitos.' },
                ]}>
                    <Input inputMode="numeric" placeholder="000.000.000-00" />
                </Form.Item>
                <Form.Item name="email" label="E-mail" rules={[
                    required('Informe o e-mail.'),
                    { type: 'email', message: 'Informe um e-mail válido.' },
                ]}>
                    <Input type="email" />
                </Form.Item>
                <Form.Item name="birth_date" label="Data de nascimento" rules={[
                    required('Informe a data de nascimento.'),
                    {
                        validator: async (_, value?: string) => {
                            if (!value)
                                return;

                            const isoDate = reverseDate(value, '/', '-');
                            if (!/^\d{2}\/\d{2}\/\d{4}$/.test(value) || dayjs(isoDate).format('YYYY-MM-DD') !== isoDate)
                                throw new Error('Informe uma data válida no formato DD/MM/AAAA.');

                            if (Number(value.slice(-4)) > currentYear)
                                throw new Error(`O ano de nascimento deve ser ${currentYear} ou anterior.`);
                        },
                    },
                ]}>
                    <DateInput maxYear={currentYear} />
                </Form.Item>
            </Form>
        </Modal>
    );
}
