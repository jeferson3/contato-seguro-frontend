import { useEffect, useState } from 'react';

import { App, Button, Form, Modal, Popconfirm, Select, Skeleton, Space, type TableColumnsType, Tag } from 'antd';

import { Request } from '@domain/@shared/request';
import { getRequestError } from '@domain/@shared/request-error';
import { hasServiceError } from '@domain/@shared/service.helper';
import type { Service } from '@domain/@shared/service.type';
import { Show } from '@domain/@shared/Show';
import { Table } from '@domain/@shared/Table';
import { listPeople } from '@domain/person/api/list-people.service';
import type { Person } from '@domain/person/people.type';

import type { Record } from '../record.type';

const roles = {
    whistleblower: 'Relatante',
    witness: 'Testemunha',
    victim: 'Vítima',
    denounced: 'Denunciado',
};

type Values = { person_id: number; type: keyof typeof roles };
type Involvement = Values & { id: number; person: Person.Model | null };
type Involvements = { involvements: Involvement[]; is_anonymous: boolean };

type Props = { record: Record.Model; onClose: () => void };

export function InvolvementsModal({ record, onClose }: Props) {
    const route = `/records/${record.id}/involvements` as const;
    const [data, setData] = useState<Involvements>();
    const [error, setError] = useState(false);
    const [involvementsRevision, setInvolvementsRevision] = useState(0);
    const [people, setPeople] = useState<Person.Model[]>();
    const [peopleError, setPeopleError] = useState(false);
    const [peopleRevision, setPeopleRevision] = useState(0);
    const [form] = Form.useForm<Values>();
    const [adding, setAdding] = useState(false);
    const [pending, setPending] = useState<'add' | number>();
    const { notification } = App.useApp();
    const fetchInvolvements = () => {
        setData(undefined);
        setError(false);
        setInvolvementsRevision(value => value + 1);
    };

    const fetchPeople = () => {
        setPeople(undefined);
        setPeopleError(false);
        setPeopleRevision(value => value + 1);
    };

    useEffect(() => {
        let active = true;

        async function loadInvolvements() {
            const response: Service.DefaultResponse<Involvements> | Service.ExceptionResponse = await Request.get(route);
            if (!active)
                return;

            if (hasServiceError(response)) {
                notification.error({ message: getRequestError(response, 'Não foi possível consultar os envolvidos.') });
                setError(true);
                return;
            }

            setData(response.data);
        }

        void loadInvolvements();
        return () => { active = false; };
    }, [route, notification, involvementsRevision]);

    useEffect(() => {
        let active = true;

        void listPeople().then(response => {
            if (!active)
                return;

            if (hasServiceError(response)) {
                notification.error({ message: getRequestError(response, 'Não foi possível consultar as pessoas.') });
                setPeopleError(true);
                return;
            }

            setPeople(response.data.people);
        });

        return () => { active = false; };
    }, [notification, peopleRevision]);

    const selectedPerson = Form.useWatch('person_id', form);
    const selectedRole = Form.useWatch('type', form);
    const busy = pending !== undefined;
    const linked = new Set(data?.involvements.map(involvement => involvement.person_id));
    const options = people?.map(person => ({
        label: `${person.name} — ${person.cpf}`,
        value: person.id,
        disabled: linked.has(person.id),
    }));

    const change = async (action: 'add' | number, values?: Values) => {
        if (busy || !data)
            return;

        setPending(action);

        const response: Service.DefaultResponse | Service.ExceptionResponse = action === 'add'
            ? await Request.post(route, values)
            : await Request.delete(`${route}/${action}`);

        setPending(undefined);

        if (hasServiceError(response)) {
            notification.error({
                message: getRequestError(response, action === 'add'
                    ? 'Não foi possível adicionar o envolvido. Tente novamente.'
                    : 'Não foi possível remover o envolvido. Tente novamente.'),
            });

            if (!(response instanceof Error) && response.statusCode === 409)
                fetchInvolvements();
            if (!(response instanceof Error) && response.statusCode === 404 && action === 'add')
                fetchPeople();

            return;
        }

        notification.success({
            message: action === 'add' ? 'Vínculo adicionado com sucesso.' : 'Vínculo removido com sucesso.',
        });

        if (action === 'add') {
            form.resetFields();
            setAdding(false);
        }
        fetchInvolvements();
    };

    const columns: TableColumnsType<Involvement> = [
        { title: 'Pessoa', render: (_, involvement) => involvement.person?.name ?? 'Pessoa excluída' },
        { title: 'Tipo', render: (_, involvement) => roles[involvement.type] },
        {
            title: 'Ações',
            render: (_, involvement) => (
                <Popconfirm
                    title="Remover envolvimento"
                    description="Deseja remover este vínculo do relato?"
                    okText="Remover"
                    cancelText="Cancelar"
                    okButtonProps={{ danger: true, loading: pending === involvement.id }}
                    onConfirm={() => change(involvement.id)}
                >
                    <Button type="link" danger disabled={busy && pending !== involvement.id}>
                        Remover
                    </Button>
                </Popconfirm>
            ),
        },
    ];

    return (
        <Modal
            open
            centered
            width={720}
            title={
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                    <span>Envolvidos — Relato #{record.id}: {record.title}</span>
                    <Show when={Boolean(data)}>
                        <Tag color={data?.is_anonymous ? 'gold' : 'blue'}>
                            {data?.is_anonymous ? 'Anônimo' : 'Identificado'}
                        </Tag>
                    </Show>
                </div>
            }
            footer={<Button onClick={onClose} disabled={busy}>Fechar</Button>}
            onCancel={onClose}
            closable={!busy}
            keyboard={!busy}
            maskClosable={!busy}
        >
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'stretch', gap: 16 }}>
                <Show when={error}>
                    <Button style={{ alignSelf: 'flex-start' }} onClick={fetchInvolvements}>Tentar consultar envolvidos novamente</Button>
                </Show>
                <Show when={!data && !error}>
                    <Skeleton active />
                </Show>
                <Show when={Boolean(data)}>
                    <Table columns={columns} dataSource={data?.involvements} />
                </Show>
                <Show when={Boolean(data) && !adding}>
                    <Button type="primary" style={{ alignSelf: 'flex-start' }} disabled={busy} onClick={() => setAdding(true)}>Adicionar</Button>
                </Show>
                <Show when={adding}>
                    <Show when={peopleError}>
                        <Button onClick={fetchPeople}>Tentar consultar pessoas novamente</Button>
                    </Show>
                    <Show when={!people && !peopleError}>
                        <Skeleton active paragraph={{ rows: 1 }} />
                    </Show>
                    <Form
                        form={form}
                        name="involvement"
                        layout="vertical"
                        disabled={busy}
                        validateTrigger={['onBlur', 'onChange']}
                        onFinish={values => change('add', values)}
                        onFinishFailed={({ errorFields }) => notification.error({
                            message: 'Confira os campos do vínculo.',
                            description: errorFields[0]?.errors[0],
                        })}
                    >
                        <Form.Item name="person_id" label="Pessoa" rules={[{ required: true, message: 'Selecione uma pessoa.' }]}>
                            <Select
                                showSearch
                                optionFilterProp="label"
                                options={options}
                                disabled={busy || !people || !data}
                                notFoundContent="Nenhuma pessoa cadastrada"
                            />
                        </Form.Item>
                        <Form.Item name="type" label="Tipo de envolvimento" rules={[{ required: true, message: 'Selecione o tipo.' }]}>
                            <Select options={Object.entries(roles).map(([value, label]) => ({ value, label }))} />
                        </Form.Item>
                        <Space>
                            <Button
                                type="primary"
                                htmlType="submit"
                                loading={pending === 'add'}
                                disabled={busy || !data || !selectedRole || !options?.some(option =>
                                    option.value === selectedPerson && !option.disabled)}
                            >
                                Salvar vínculo
                            </Button>
                            <Button onClick={() => {
                                form.resetFields();
                                setAdding(false);
                            }}>
                                Cancelar
                            </Button>
                        </Space>
                    </Form>
                </Show>
            </div>
        </Modal>
    );
}
