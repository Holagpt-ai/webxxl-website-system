import { NextResponse } from 'next/server'
import { createPostizSocialPublisher } from '@/lib/platform/providers/postiz-social'
import { socialRouteError } from '@/lib/platform/social/http'
import { requireSocialApiActor } from '@/lib/platform/social/route-auth'
import { reconcileSocialPublicationPrisma } from '@/lib/platform/social/scheduling-gateway-prisma'
import { socialResultHttpStatus } from '@/lib/platform/social/social-api-map'

type Params = { params: Promise<{ id: string }> }

export async function POST(_request: Request, { params }: Params) {
  try {
    const { id: publicationId } = await params
    const actor = await requireSocialApiActor()
    const result = await reconcileSocialPublicationPrisma(
      createPostizSocialPublisher(),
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