import { ForbiddenException } from '@nestjs/common';
export function ownerOnly(ownerId: number, actorId: number): void {
  if (ownerId !== actorId) {
    throw new ForbiddenException(
      'Seul le propriétaire peut modifier ou supprimer cette ressource',
    );
  }
}
