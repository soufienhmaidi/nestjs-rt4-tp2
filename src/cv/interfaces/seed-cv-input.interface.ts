import { CreateCvDto } from '../dto/create-cv.dto';
// Entrée interne du seed ; userId n'est jamais accepté par le DTO HTTP.
export interface SeedCvInput extends CreateCvDto {
  userId: number;
}
