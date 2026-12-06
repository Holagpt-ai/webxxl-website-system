import { NextResponse } from 'next/server'
import { createPostizSocialPublisherForCustomer } from '@/lib/platform/social/postiz-tenant-publisher'
import { socialRouteError } from '@/lib/platform/social/http'
import { requireSocialApiActor } from '@/lib/platform/social/route-auth'
import { reconcileSocialPublicationPrisma } from '@/lib/platform/social/scheduling-gateway-prisma'
import { socialResultHttpStatus } from '@/lib/platform/social/social-api-map'

type Params = { params: Promise<{ id: string }> }

export async function POST(_request: Request, { params }: Params) {
  try {
    const { id: publicationId } = await params
    const actor = await requireSocialApiActor()
    const tenant = await createPostizSocialPublisherForCustomer({
      customerAccountId: actor.customerAccountId,
    })
    if (!tenant.ok) {
      return NextResponse.json(
        { code: tenant.code, message: tenant.message },
        { status: socialResultHttpStatus(tenant.code) },
      )
    }
    const result = await reconcileSocialPublicationPrisma(
      tenant.value.publisher,
      publicationId,
      actor.customerAccountId,
    )
    if (!result.ok) {
      return NextResponse.json(
        { code: result.code, message: result.message },
        { status: socialResultHttpStatus(result.code) },
      )
    }
    return NextResponse.json({ publication: result.value }, { status: 200 })
  } catch (error) {
    return socialRouteError(error)
  }
}