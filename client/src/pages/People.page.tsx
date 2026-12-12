import { Button, Popconfirm, Row, Space, type TableColumnsType, Typography } from 'antd';

import { DeleteOutlined, EditOutlined } from '@ant-design/icons';
import { Show } from '@domain/@shared/Show';
import { Table } from '@domain/@shared/Table';
import { formatCpf } from '@domain/person/format-cpf';
import { PeopleContextProvider } from '@domain/person/People.context';
import type { Person } from '@domain/person/people.type';
import { PersonModal } from '@domain/person/PersonModal';

export function People() {
    return (
        <PeopleContextProvider>
            {({ people, isLoading, error, fetchPeople, selected, openForm, deleting, remove }) => {
                const columns: TableColumnsType<Person.Model> = [
                    { title: 'Nome completo', dataIndex: 'name' },
                    { title: 'CPF', dataIndex: 'cpf', render: formatCpf },
                    { title: 'E-mail', dataIndex: 'email' },
                    {
                        title: 'Nascimento',
                        dataIndex: 'birth_date',
                        render: (date: string) => date.slice(0, 10).split('-').reverse().join('/'),
                    },
                    {
                        title: 'Ações',
                        render: (_, person) => (
                            <Space>
                                <Button
                                    type="text"
                                    icon={<EditOutlined />}
                                    aria-label={`Editar ${person.name}`}
                                    disabled={deleting !== undefined}
                                    onClick={() => openForm(person)}
                                />
                                <Popconfirm
                                    title="Excluir pessoa"
                                    description={`Deseja excluir ${person.name}?`}
                                    okText="Excluir"
                                    cancelText="Cancelar"
                                    okButtonProps={{ danger: true, loading: deleting === person.id }}
                                    onConfirm={() => remove(person.id)}
                                >
                                    <Button
                                        type="text"
                                        danger
                                        icon={<DeleteOutlined />}
                                        aria-label={`Excluir ${person.name}`}
                                        disabled={deleting !== undefined && deleting !== person.id}
                                    />
                                </Popconfirm>
                            </Space>
                        ),
                    },
                ];

                return (
                    <main>
                        <Row justify="space-between" align="middle">
                            <Typography.Title level={3}>Pessoas</Typography.Title>
                            <Button type="primary" disabled={deleting !== undefined} onClick={() => openForm(null)}>
                                Cadastrar
                            </Button>
                        </Row>
                        <Show when={Boolean(error)}>
                            <Button onClick={fetchPeople}>Tentar consultar pessoas novamente</Button>
                        </Show>
                        <Show when={!error}>
                            <Table
                                columns={columns}
                                dataSource={people}
                                loading={isLoading}
                            />
                        </Show>

                        <Show when={selected !== undefined}>
                            <PersonModal />
                        </Show>
                    </main>
                );
            }}
        </PeopleContextProvider>
    );
}
