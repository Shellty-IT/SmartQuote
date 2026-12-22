import {
    apiRequest,
    deleteTestUser,
    disconnectPrisma,
    registerAndLogin,
    startTestServer,
    type TestServer,
    type TestUser,
} from './helpers/testServer';

interface Contract {
    id: string;
    number: string;
    status: string;
    sentAt: string | null;
}

describe('Contracts integration', () => {
    let server: TestServer;
    let owner: TestUser;
    let clientId: string;

    const request = <T>(method: string, path: string, body?: unknown) =>
        apiRequest<T>(server.baseUrl, method, path, { token: owner.token, body });

    const createContract = async () => {
        const res = await request<Contract>('POST', '/api/contracts', {
            clientId,
            title: 'Umowa integracyjna',
            items: [{ name: 'Usługa', quantity: 1, unitPrice: 100 }],
        });
        expect(res.status).toBe(201);
        return res.body.data!;
    };

    beforeAll(async () => {
        server = await startTestServer();
        owner = await registerAndLogin(server.baseUrl);
        const res = await request<{ id: string }>('POST', '/api/clients', { name: 'Klient', type: 'COMPANY' });
        clientId = res.body.data!.id;
    });

    afterAll(async () => {
        await deleteTestUser(owner.userId);
        await server.close();
        await disconnectPrisma();
    });

    it('does not reuse a taken number after an older contract is deleted', async () => {
        const first = await createContract();
        const second = await createContract();
        expect((await request('DELETE', `/api/contracts/${first.id}`)).status).toBe(200);

        const third = await createContract();

        expect(second.number).toMatch(/^UMW\/\d{4}\/002$/);
        expect(third.number).toMatch(/^UMW\/\d{4}\/003$/);
    });

    it('gives concurrent requests different numbers', async () => {
        const contracts = await Promise.all([createContract(), createContract(), createContract()]);

        expect(new Set(contracts.map((contract) => contract.number)).size).toBe(3);
    });

    it('signs a published contract once', async () => {
        const { id } = await createContract();
        const publish = await request<{ publicToken: string }>('POST', `/api/contracts/${id}/publish`);
        const publicPath = `/api/public/contracts/${publish.body.data!.publicToken}`;
        const signature = {
            signerName: 'Jan Kowalski',
            signerEmail: 'jan@test.local',
            signatureImage: 'data:image/png;base64,AAAA',
        };

        const tooEarly = await apiRequest(server.baseUrl, 'POST', `${publicPath}/sign`, { body: signature });
        expect(tooEarly.body.error?.code).toBe('INVALID_STATUS');

        const sent = await request<Contract>('PUT', `/api/contracts/${id}/status`, { status: 'PENDING_SIGNATURE' });
        expect(sent.body.data!.sentAt).not.toBeNull();

        const signed = await apiRequest(server.baseUrl, 'POST', `${publicPath}/sign`, { body: signature });
        expect(signed.status).toBe(200);

        const again = await apiRequest(server.baseUrl, 'POST', `${publicPath}/sign`, { body: signature });
        expect(again.status).toBe(409);

        const view = await apiRequest<{ contract: { status: string; signatureLog: { signerName: string } } }>(
            server.baseUrl, 'GET', publicPath,
        );
        expect(view.body.data!.contract).toMatchObject({
            status: 'ACTIVE',
            signatureLog: { signerName: 'Jan Kowalski' },
        });
        expect(view.body.data!.contract.signatureLog).not.toHaveProperty('ipAddress');
    });

    it('counts the value of a duplicated offer in the statistics', async () => {
        const offer = await request<{ id: string }>('POST', '/api/offers', {
            clientId,
            title: 'Oferta',
            items: [{ name: 'Usługa', quantity: 1, unitPrice: 100, vatRate: 23 }],
        });
        expect((await request('POST', `/api/offers/${offer.body.data!.id}/duplicate`)).status).toBe(201);

        const stats = await request<{ total: number; totalValue: number }>('GET', '/api/offers/stats');

        expect(stats.body.data).toMatchObject({ total: 2, totalValue: 246 });
    });
});
