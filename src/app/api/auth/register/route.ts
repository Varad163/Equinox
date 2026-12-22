import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import bcrypt from "bcryptjs"

export async function POST(request: NextRequest) {
  try {
    const { name, email, password } = await request.json()

    if (!name || !email || !password) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      )
    }

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email }
    })

    if (existingUser) {
      return NextResponse.json(
        { error: "User already exists" },
        { status: 400 }
      )
    }

    // Hash password if not already hashed (handles both frontend-hashed or raw passwords)
    const isAlreadyHashed =
      typeof password === "string" &&
      (password.startsWith("$2a$") || password.startsWith("$2b$") || password.startsWith("$2y$"))

    const hashedPassword = isAlreadyHashed
      ? password
      : await bcrypt.hash(password, 12)

    // Create new user
    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
      }
    })

    return NextResponse.json(
      { message: "User created successfully", userId: user.id },
      { status: 201 }
    )
  } catch (error) {
    console.error("Registration error:", error)
    return NextResponse.json(
      { 
        error: process.env.NODE_ENV === "development" && error instanceof Error
          ? error.message
          : "Internal server error" 
      },
      { status: 500 }
    )
  }
}
