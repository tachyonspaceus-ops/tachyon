import NextAuth from "next-auth";
import GoogleProvider from "next-auth/providers/google";

const handler = NextAuth({
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
  ],
  callbacks: {
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub!;
      }
      return session;
    },
    async redirect({ url, baseUrl }) {
      // Only redirect to dashboard after sign in
      // If user is already on another page, don't redirect
      if (url.startsWith(baseUrl + "/api/auth/callback")) {
        return baseUrl + "/dashboard";
      }
      return url;
    },
  },
});

export { handler as GET, handler as POST };