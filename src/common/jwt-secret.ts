export function jwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error(
      'JWT_SECRET doit contenir au moins 32 caractères. Copier .env.example vers .env.',
    );
  }
  return secret;
}
