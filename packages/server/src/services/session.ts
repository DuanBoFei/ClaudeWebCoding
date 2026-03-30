import { PrismaClient } from '@prisma/client';
import type { Session, Message, Result } from '@claude-web/shared';
import { ok, err } from '@claude-web/shared';

const prisma = new PrismaClient();

export async function createSession(title: string): Promise<Result<Session>> {
  try {
    const session = await prisma.session.create({
      data: { title },
    });

    return ok({
      id: session.id,
      title: session.title,
      createdAt: session.createdAt.getTime(),
      updatedAt: session.updatedAt.getTime(),
      messageCount: session.messageCount,
      tokenUsage: session.tokenUsage,
      model: session.model,
    });
  } catch (error) {
    return err(`Failed to create session: ${error}`);
  }
}

export async function getSession(id: string): Promise<Result<Session & { messages: Message[] }>> {
  try {
    const session = await prisma.session.findUnique({
      where: { id },
      include: { messages: { orderBy: { timestamp: 'asc' } } },
    });

    if (!session) {
      return err('Session not found');
    }

    return ok({
      id: session.id,
      title: session.title,
      createdAt: session.createdAt.getTime(),
      updatedAt: session.updatedAt.getTime(),
      messageCount: session.messageCount,
      tokenUsage: session.tokenUsage,
      model: session.model,
      messages: session.messages.map((m) => ({
        id: m.id,
        sessionId: m.sessionId,
        role: m.role as 'user' | 'assistant' | 'system',
        content: m.content,
        timestamp: m.timestamp.getTime(),
        metadata: m.metadata ? JSON.parse(m.metadata) : undefined,
      })),
    });
  } catch (error) {
    return err(`Failed to get session: ${error}`);
  }
}

export async function listSessions(limit = 20): Promise<Result<Session[]>> {
  try {
    const sessions = await prisma.session.findMany({
      orderBy: { updatedAt: 'desc' },
      take: limit,
    });

    return ok(
      sessions.map((s) => ({
        id: s.id,
        title: s.title,
        createdAt: s.createdAt.getTime(),
        updatedAt: s.updatedAt.getTime(),
        messageCount: s.messageCount,
        tokenUsage: s.tokenUsage,
        model: s.model,
      }))
    );
  } catch (error) {
    return err(`Failed to list sessions: ${error}`);
  }
}

export async function saveMessage(
  sessionId: string,
  role: 'user' | 'assistant' | 'system',
  content: string,
  metadata?: Record<string, unknown>
): Promise<Result<Message>> {
  try {
    const message = await prisma.message.create({
      data: {
        sessionId,
        role,
        content,
        metadata: metadata ? JSON.stringify(metadata) : null,
      },
    });

    // Update session message count
    await prisma.session.update({
      where: { id: sessionId },
      data: { messageCount: { increment: 1 } },
    });

    return ok({
      id: message.id,
      sessionId: message.sessionId,
      role: message.role as 'user' | 'assistant' | 'system',
      content: message.content,
      timestamp: message.timestamp.getTime(),
      metadata: metadata,
    });
  } catch (error) {
    return err(`Failed to save message: ${error}`);
  }
}

export async function deleteSession(id: string): Promise<Result<void>> {
  try {
    await prisma.session.delete({ where: { id } });
    return ok(undefined);
  } catch (error) {
    return err(`Failed to delete session: ${error}`);
  }
}
