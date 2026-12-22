// Real HTTP + real Postgres — see helpers/testServer.ts. Covers the public,
// unauthenticated offer-viewing routes, which have no equivalent unit-test
// coverage of the full route → validate → controller → service chain.
jest.mock('../services/shared/postmortem.utils', () => ({ triggerPostMortem: jest.fn() }));

import {
    apiRequest,
    deleteTestUser,
    disconnectPrisma,
    registerAndLogin,
    startTestServer,
    type TestServer,
    type TestUser,
} from './helpers/testServer';
import { publicOfferRepository } from '../repositories/publicOffer.repository';

describe('Public offers integration', () => {
    let server: TestServer;
    let owner: TestUser;
    let clientId: string;

    beforeAll(async () => {
        server = await startTestServer();
        owner = await registerAndLogin(server.baseUrl);

        const clientRes = await apiRequest<{ id: string }>(server.baseUrl, 'POST', '/api/clients', {
            token: owner.token,
            body: { name: 'Publiczny Klient Sp. z o.o.', type: 'COMPANY' },
        });
        clientId = clientRes.body.data!.id;
    });

    afterAll(async () => {
        await deleteTestUser(owner.userId);
        await server.close();
        await disconnectPrisma();
    });

    async function createAndPublishOffer(): Promise<string> {
        const createRes = await apiRequest<{ id: string }>(server.baseUrl, 'POST', '/api/offers', {
            token: owner.token,
            body: {
                clientId,
                title: 'Publiczna oferta testowa',
                items: [{ name: 'Usługa', quantity: 1, unitPrice: 1000, vatRate: 23 }],
            },
        });
        const offerId = createRes.body.data!.id;

        const publishRes = await apiRequest<{ publicToken: string }>(
            server.baseUrl,
            'POST',
            `/api/offers/${offerId}/publish`,
            { token: owner.token },
        );
        return publishRes.body.data!.publicToken;
    }

    it('returns 404 for a token that does not exist', async () => {
        const res = await apiRequest(server.baseUrl, 'GET', '/api/public/offers/this-token-does-not-exist');
        expect(res.status).toBe(404);
        expect(res.body.error?.code).toBe('OFFER_NOT_FOUND');
    });

    it('serves a published offer by its public token, unauthenticated', async () => {
        const token = await createAndPublishOffer();

        const res = await apiRequest<{ expired: boolean; decided: boolean }>(
            server.baseUrl,
            'GET',
            `/api/public/offers/${token}`,
        );

        expect(res.status).toBe(200);
        expect(res.body.data?.expired).toBe(false);
        expect(res.body.data?.decided).toBe(false);
    });

    it('registers a view against the public offer without requiring auth', async () => {
        const token = await createAndPublishOffer();

        const res = await apiRequest(server.baseUrl, 'POST', `/api/public/offers/${token}/view`, {
            body: {},
        });

        expect(res.status).toBe(200);
    });

    it('marks a sent offer as viewed', async () => {
        const token = await createAndPublishOffer();
        const offerPath = `/api/public/offers/${token}`;

        await apiRequest(server.baseUrl, 'POST', `${offerPath}/view`, { body: {} });

        const offer = await apiRequest<{ offer: { status: string } }>(server.baseUrl, 'GET', offerPath);
        expect(offer.body.data!.offer.status).toBe('VIEWED');
    });

    it('keeps the decision when a slower view request finishes after it', async () => {
        const token = await createAndPublishOffer();
        const offerPath = `/api/public/offers/${token}`;
        const findByTokenForView = publicOfferRepository.findByTokenForView;
        jest.spyOn(publicOfferRepository, 'findByTokenForView').mockImplementationOnce((async (viewedToken: string) => {
            const offerBeforeDecision = await findByTokenForView(viewedToken);
            await apiRequest(server.baseUrl, 'POST', `${offerPath}/reject`, { body: {} });
            return offerBeforeDecision;
        }) as unknown as typeof findByTokenForView);

        const view = await apiRequest(server.baseUrl, 'POST', `${offerPath}/view`, { body: {} });
        expect(view.status).toBe(200);

        const offer = await apiRequest<{ offer: { status: string } }>(server.baseUrl, 'GET', offerPath);
        expect(offer.body.data!.offer.status).toBe('REJECTED');
    });

    it('rejects an accept request with a malformed body via 422', async () => {
        const token = await createAndPublishOffer();

        const res = await apiRequest(server.baseUrl, 'POST', `/api/public/offers/${token}/accept`, {
            body: { notAValidField: true },
        });

        // acceptPublicOfferSchema requires specific fields — an unrelated body
        // must fail validation rather than silently accepting the offer.
        expect(res.status).toBe(422);
    });

    it('records only one decision when a client accepts and rejects at the same time', async () => {
        for (let attempt = 0; attempt < 5; attempt++) {
            const token = await createAndPublishOffer();
            const offerPath = `/api/public/offers/${token}`;
            const { body } = await apiRequest<{ offer: { items: { id: string }[] } }>(server.baseUrl, 'GET', offerPath);
            const selectedItems = body.data!.offer.items.map(({ id }) => ({ id, isSelected: true, quantity: 1 }));

            const [accepted, rejected] = await Promise.all([
                apiRequest(server.baseUrl, 'POST', `${offerPath}/accept`, {
                    body: { confirmationChecked: true, selectedItems },
                }),
                apiRequest(server.baseUrl, 'POST', `${offerPath}/reject`, { body: {} }),
            ]);

            expect([accepted.status, rejected.status].sort()).toEqual([200, 409]);

            const decided = await apiRequest<{ offer: { status: string } }>(server.baseUrl, 'GET', offerPath);
            expect(decided.body.data!.offer.status).toBe(accepted.status === 200 ? 'ACCEPTED' : 'REJECTED');
        }
    });
});
