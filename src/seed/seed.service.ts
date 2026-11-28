import { Injectable } from '@nestjs/common';
import { UserService } from '../user/user.service';
import { SkillService } from '../skill/skill.service';
import { CvService } from '../cv/cv.service';
@Injectable()
export class SeedService {
  constructor(
    private readonly users: UserService,
    private readonly skills: SkillService,
    private readonly cvs: CvService,
  ) {}

  async run(): Promise<void> {
    const password = process.env.SEED_PASSWORD;
    if (!password || password.length < 8)
      throw new Error('Définir SEED_PASSWORD (8 caractères minimum).');
    const accounts = [];
    for (const username of ['admin', 'alice', 'bob']) {
      accounts.push(
        await this.users.ensureSeedUser(
          { username, email: `${username}@example.test`, password },
          username === 'admin' ? 'admin' : 'user',
        ),
      );
    }
    const competencies = [];
    for (const designation of ['Angular', 'NestJS', 'TypeScript', 'Réseaux']) {
      competencies.push(await this.skills.ensureSeedSkill(designation));
    }
    for (let index = 1; index < accounts.length; index++) {
      await this.cvs.ensureSeedCv({
        name: 'Exemple',
        firstname: accounts[index].username,
        age: 24,
        cin: `0000000${index}`,
        job: 'Ingénieur',
        path: '',
        userId: accounts[index].id,
        skillIds: competencies.slice(index - 1, index + 1).map((skill) => skill.id),
      });
    }
  }
}
