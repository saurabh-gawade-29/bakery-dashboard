import { Role } from "@prisma/client"
import { DefaultSession } from "next-auth"

// Augment the built-in NextAuth session and JWT types to include role and id
declare module "next-auth" {
  interface Session {
    user: {
      id: string
      role: Role
    } & DefaultSession["user"]
  }

  interface User {
    role: Role
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string
    role: Role
  }
}
