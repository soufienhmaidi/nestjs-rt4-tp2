import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Skill } from './entities/skill.entity';
import { CreateSkillDto } from './dto/create-skill.dto';
import { UpdateSkillDto } from './dto/update-skill.dto';
import { rethrowUniqueConflict } from '../common/repository-errors';
@Injectable()
export class SkillService {
  constructor(@InjectRepository(Skill) private readonly skills: Repository<Skill>) {}

  findAll(): Promise<Skill[]> {
    return this.skills.find();
  }

  async findOne(id: number): Promise<Skill> {
    const skill = await this.skills.findOneBy({ id });
    if (!skill) throw new NotFoundException('Compétence introuvable');
    return skill;
  }

  async findByIds(ids: number[]): Promise<Skill[]> {
    const skills = await this.skills.findBy({ id: In(ids) });
    if (skills.length !== ids.length)
      throw new BadRequestException('Compétence inconnue');
    return skills;
  }

  async create(dto: CreateSkillDto): Promise<Skill> {
    try {
      return await this.skills.save(this.skills.create(dto));
    } catch (error) {
      rethrowUniqueConflict(error, 'Compétence existante');
    }
  }

  async update(id: number, dto: UpdateSkillDto): Promise<Skill> {
    const skill = await this.findOne(id);
    try {
      return await this.skills.save(Object.assign(skill, dto));
    } catch (error) {
      rethrowUniqueConflict(error, 'Compétence existante');
    }
  }

  async remove(id: number): Promise<{ deleted: boolean }> {
    await this.skills.remove(await this.findOne(id));
    return { deleted: true };
  }

  async ensureSeedSkill(designation: string): Promise<Skill> {
    return (await this.skills.findOneBy({ designation })) ?? this.create({ designation });
  }
}
