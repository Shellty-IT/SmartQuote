import { mergeWithDefaults, type ProposalBlocks } from './proposal-blocks'
import { mergeShopWithDefaults, type ShopBlocks } from './shop-blocks'
import { mergeWebsiteV2WithDefaults, type WebsiteV2Blocks } from './website-v2-blocks'
import { mergeWebsiteV3WithDefaults, type WebsiteV3Blocks } from './website-v3-blocks'
import { mergeSupportWithDefaults, type SupportBlocks } from './support-blocks'
import { mergeMobileAppWithDefaults, type MobileAppBlocks } from './mobile-app-blocks'
import { mergeMobileSimpleWithDefaults, type MobileSimpleBlocks } from './mobile-simple-blocks'
import { mergeUniversalWithDefaults, type UniversalBlocks } from './universal-blocks'

export interface OfferBlocks {
    proposal: ProposalBlocks
    shop: ShopBlocks
    website_v2: WebsiteV2Blocks
    website_v3: WebsiteV3Blocks
    support: SupportBlocks
    mobile_app: MobileAppBlocks
    mobile_simple: MobileSimpleBlocks
    universal: UniversalBlocks
}

export type OfferBlockTemplate = keyof OfferBlocks

export const mergeOfferBlocks: { [K in OfferBlockTemplate]: (saved: unknown, clientName?: string) => OfferBlocks[K] } = {
    proposal: (saved, clientName) => mergeWithDefaults(saved as Partial<ProposalBlocks> | null, clientName),
    shop: saved => mergeShopWithDefaults(saved as Partial<ShopBlocks> | null),
    website_v2: saved => mergeWebsiteV2WithDefaults(saved as Partial<WebsiteV2Blocks> | null),
    website_v3: saved => mergeWebsiteV3WithDefaults(saved as Partial<WebsiteV3Blocks> | null),
    support: saved => mergeSupportWithDefaults(saved ?? {}),
    mobile_app: saved => mergeMobileAppWithDefaults(saved ?? {}),
    mobile_simple: saved => mergeMobileSimpleWithDefaults(saved ?? {}),
    universal: saved => mergeUniversalWithDefaults(saved ?? {}),
}
