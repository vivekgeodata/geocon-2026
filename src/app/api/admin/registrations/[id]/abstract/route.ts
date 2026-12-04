import { NextRequest } from "next/server";
import { AdminMutationError, runAdminMutation } from "@/lib/audit";
import { abstractSchema, countWords } from "@/lib/validators";

/**
 * Admin Secretariat Abstract Correction / Entry Endpoint (PATCH)
 * Allows admins to correct or add structured abstracts even on locked registrations.
 */
export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;

  return runAdminMutation(
    request,
    {
      permission: "registrations:edit",
      schema: abstractSchema,
    },
    async ({ admin, input, tx }) => {
      const user = await tx.user.findUnique({
        where: { id },
        include: { abstract: true },
      });

      if (!user || user.role !== "USER" || user.deletedAt !== null) {
        throw new AdminMutationError("Participant not found", 404);
      }

      const wordCount = countWords(input.body);
      const before = user.abstract;

      const updatedAbstract = await tx.abstract.upsert({
        where: { userId: user.id },
        update: {
          title: input.title,
          authors: input.authors,
          affiliations: input.affiliations,
          keywords: input.keywords,
          legacyAuthorsText: null,
          correspondingEmail: input.correspondingEmail,
          mode: input.mode,
          body: input.body,
          wordCount,
          editedByAdminId: admin.id,
          editedByAdminAt: new Date(),
        },
        create: {
          userId: user.id,
          title: input.title,
          authors: input.authors,
          affiliations: input.affiliations,
          keywords: input.keywords,
          legacyAuthorsText: null,
          correspondingEmail: input.correspondingEmail,
          mode: input.mode,
          body: input.body,
          wordCount,
          editedByAdminId: admin.id,
          editedByAdminAt: new Date(),
        },
      });

      if (user.participationType !== "ABSTRACT") {
        await tx.user.update({
          where: { id: user.id },
          data: { participationType: "ABSTRACT" },
        });
      }

      return {
        result: {
          message: "Abstract updated by Secretariat.",
          abstract: updatedAbstract,
        },
        audit: {
          action: before ? "ABSTRACT_EDITED_BY_ADMIN" : "ABSTRACT_CREATED_BY_ADMIN",
          entityType: "Abstract",
          entityId: updatedAbstract.id,
          summary: `${before ? "Edited" : "Created"} abstract for ${user.email}`,
          before: before
            ? {
                title: before.title,
                mode: before.mode,
                wordCount: before.wordCount,
                correspondingEmail: before.correspondingEmail,
              }
            : null,
          after: {
            title: updatedAbstract.title,
            mode: updatedAbstract.mode,
            wordCount: updatedAbstract.wordCount,
            correspondingEmail: updatedAbstract.correspondingEmail,
          },
        },
      };
    }
  );
}
