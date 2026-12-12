import { createContext, type ReactNode, useCallback, useContext, useEffect, useState } from 'react';

import { App } from 'antd';

import { getRequestError } from '@domain/@shared/request-error';
import { hasServiceError } from '@domain/@shared/service.helper';
import { UnknownContextError } from '@domain/@shared/unknown-context-error';

import { createPerson } from './api/create-person.service';
import { deletePerson } from './api/delete-person.service';
import { listPeople } from './api/list-people.service';
import { updatePerson } from './api/update-person.service';
import type { Person } from './people.type';

type Value = {
    people: Person.Model[];
    isLoading: boolean;
    error?: string;
    fetchPeople: () => Promise<void>;
    selected?: Person.Model | null;
    openForm: (person: Person.Model | null) => void;
    closeForm: () => void;
    saving: boolean;
    save: (fields: Person.Fields) => Promise<void>;
    deleting?: number;
    remove: (id: number) => Promise<void>;
};

const PeopleContext = createContext<Value | null>(null);

export function PeopleContextProvider({ children }: { children: (value: Value) => ReactNode }) {
    const [people, setPeople] = useState<Person.Model[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string>();
    const [selected, setSelected] = useState<Person.Model | null>();
    const [deleting, setDeleting] = useState<number>();
    const [saving, setSaving] = useState(false);
    const { notification } = App.useApp();

    const fetchPeople = useCallback(async () => {
        setIsLoading(true);
        setError(undefined);
        const response = await listPeople();
        setIsLoading(false);

        if (hasServiceError(response)) {
            const message = getRequestError(response, 'Não foi possível consultar as pessoas.');
            notification.error({ message });
            setError(message);
            return;
        }

        setPeople(response.data.people);
    }, [notification]);

    useEffect(() => {
        void fetchPeople();
    }, [fetchPeople]);

    const remove = async (id: number) => {
        if (deleting !== undefined)
            return;

        setDeleting(id);
        const response = await deletePerson(id);
        setDeleting(undefined);

        if (hasServiceError(response)) {
            notification.error({
                message: getRequestError(response, 'Não foi possível excluir a pessoa. Tente novamente.'),
            });
            return;
        }

        notification.success({ message: 'Pessoa excluída com sucesso.' });
        void fetchPeople();
    };

    const save = async (fields: Person.Fields) => {
        if (saving)
            return;

        setSaving(true);

        const payload: Person.Fields = {
            name: fields.name.trim(),
            cpf: fields.cpf.replace(/\D/g, ''),
            email: fields.email.trim(),
            birth_date: fields.birth_date.split('/').reverse().join('-'),
        };
        const response = selected
            ? await updatePerson(selected.id, payload)
            : await createPerson(payload);

        setSaving(false);

        if (hasServiceError(response)) {
            notification.error({
                message: getRequestError(response, 'Não foi possível salvar a pessoa. Tente novamente.'),
            });
            return;
        }

        notification.success({
            message: selected ? 'Pessoa atualizada com sucesso.' : 'Pessoa cadastrada com sucesso.',
        });
        setSelected(undefined);
        void fetchPeople();
    };

    const value: Value = {
        people,
        isLoading,
        error,
        fetchPeople,
        selected,
        openForm: setSelected,
        closeForm: () => setSelected(undefined),
        saving,
        save,
        deleting,
        remove,
    };

    return (
        <PeopleContext.Provider value={value}>
            {children(value)}
        </PeopleContext.Provider>
    );
}

// eslint-disable-next-line react-refresh/only-export-components
export function usePeopleContext() {
    const context = useContext(PeopleContext);

    if (!context)
        throw new UnknownContextError();

    return context;
}
