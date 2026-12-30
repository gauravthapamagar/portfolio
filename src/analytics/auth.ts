import { getServerSession, type NextAuthOptions, type Session } from 'next-auth'
import GitHub from 'next-auth/providers/github'

const isOwner = (id: unknown) => !!process.env.ADMIN_GITHUB_ID && String(id) === process.env.ADMIN_GITHUB_ID

export const authOptions: NextAuthOptions = {
  providers: [GitHub({
    clientId: process.env.GITHUB_CLIENT_ID ?? '',
    clientSecret: process.env.GITHUB_CLIENT_SECRET ?? '',
    authorization: { params: { scope: 'read:user' } },
  })],
  session: { strategy: 'jwt', maxAge: 7 * 86_400 },
  pages: { signIn: '/admin/analytics', error: '/admin/analytics' },
  callbacks: {
    signIn: ({ account }) => account?.provider === 'github' && isOwner(account.providerAccountId),
    // token.sub is the GitHub number. The browser's copy of the session needs nothing else.
    session: ({ session, token }) => ({ expires: session.expires, user: { id: token.sub } as Session['user'] }),
  },
}

/** Every admin page and API asks this itself, on the server. */
export async function isAdmin() {
  if (!process.env.ADMIN_GITHUB_ID || !process.env.NEXTAUTH_SECRET) return false
  const session = (await getServerSession(authOptions)) as { user?: { id?: string } } | null
  return isOwner(session?.user?.id)
}
