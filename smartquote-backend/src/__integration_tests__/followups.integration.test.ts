import {
    apiRequest,
    deleteTestUser,
    disconnectPrisma,
    registerAndLogin,
    startTestServer,
    type TestServer,
    type TestUser,
} from './helpers/testServer';

describe('Follow-ups integration', () => {
    let server: TestServer;
    let owner: TestUser;
    let otherUser: TestUser;

    const createOverdueFollowUp = async ({ token }: TestUser) => {
        const res = await apiRequest<{ id: string }>(server.baseUrl, 'POST', '/api/followups', {
            token,
            body: { title: 'Zadzwonić', type: 'CALL', dueDate: '2020-01-01T10:00:00.000Z' },
        });
        expect(res.status).toBe(201);
        return res.body.data!.id;
    };

    const getStatus = async ({ token }: TestUser, id: string) => {
        const res = await apiRequest<{ status: string }>(server.baseUrl, 'GET', `/api/followups/${id}`, { token });
        return res.body.data!.status;
    };

    beforeAll(async () => {
        server = await startTestServer();
        owner = await registerAndLogin(server.baseUrl);
        otherUser = await registerAndLogin(server.baseUrl);
    });

    afterAll(async () => {
        await deleteTestUser(owner.userId);
        await deleteTestUser(otherUser.userId);
        await server.close();
        await disconnectPrisma();
    });

    it('marks only the follow-ups of the signed-in user as overdue', async () => {
        const ownId = await createOverdueFollowUp(owner);
        const foreignId = await createOverdueFollowUp(otherUser);

        const res = await apiRequest<{ updated: number }>(server.baseUrl, 'POST', '/api/followups/mark-overdue', {
            token: owner.token,
        });

        expect(res.body.data).toEqual({ updated: 1 });
        expect(await getStatus(owner, ownId)).toBe('OVERDUE');
        expect(await getStatus(otherUser, foreignId)).toBe('PENDING');
    });

    it('clears optional fields sent as null', async () => {
        const created = await apiRequest<{ id: string }>(server.baseUrl, 'POST', '/api/followups', {
            token: owner.token,
            body: {
                title: 'Oferta', type: 'CALL', dueDate: '2030-01-01', description: 'Opis', notes: 'Notatka', clientId: null,
            },
        });
        expect(created.status).toBe(201);

        const res = await apiRequest<{ description: string | null; notes: string | null; clientId: string | null }>(
            server.baseUrl,
            'PUT',
            `/api/followups/${created.body.data!.id}`,
            { token: owner.token, body: { description: null, notes: null, clientId: null, offerId: null, contractId: null } },
        );

        expect(res.status).toBe(200);
        expect(res.body.data).toMatchObject({ description: null, notes: null, clientId: null });
    });
});
