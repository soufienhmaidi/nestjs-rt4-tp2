import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Cv } from './entities/cv.entity';
import { CreateCvDto } from './dto/create-cv.dto';
import { UpdateCvDto } from './dto/update-cv.dto';
import { UserService } from '../user/user.service';
import { SkillService } from '../skill/skill.service';
import { ownerOnly } from '../common/owner-only';
import { SeedCvInput } from './interfaces/seed-cv-input.interface';
import { User } from '../user/entities/user.entity';
import { ForbiddenException } from '@nestjs/common';
import { rethrowUniqueConflict } from '../common/repository-errors';
@Injectable()
export class CvService {
  constructor(
    @InjectRepository(Cv) private readonly cvs: Repository<Cv>,
    private readonly users: UserService,
    private readonly skills: SkillService,
  ) {}

  findAll(actor: User): Promise<Cv[]> {
    return this.cvs.find({
      where: actor.role === 'admin' ? {} : { user: { id: actor.id } },
      relations: { user: true, skills: true },
    });
  }

  async findVisible(id: number, actor: User): Promise<Cv> {
    const cv = await this.findOne(id);
    if (actor.role !== 'admin' && cv.user.id !== actor.id) throw new ForbiddenException();
    return cv;
  }

  async findOne(id: number): Promise<Cv> {
    const cv = await this.cvs.findOne({
      where: { id },
      relations: { user: true, skills: true },
    });
    if (!cv) throw new NotFoundException('CV introuvable');
    return cv;
  }

  async create(dto: CreateCvDto, userId: number): Promise<Cv> {
    const { skillIds = [], ...data } = dto;
    const user = await this.users.findOne(userId);
    const skills = await this.skills.findByIds(skillIds);
    try {
      return await this.cvs.save(this.cvs.create({ ...data, user, skills }));
    } catch (error) {
      rethrowUniqueConflict(error, 'Un CV avec ce CIN existe déjà pour cet utilisateur');
    }
  }

  async update(id: number, dto: UpdateCvDto, actorId: number): Promise<Cv> {
    const cv = await this.findOne(id);
    ownerOnly(cv.user.id, actorId);
    const { skillIds, ...data } = dto;
    Object.assign(cv, data);
    if (skillIds !== undefined) cv.skills = await this.skills.findByIds(skillIds);
    try {
      return await this.cvs.save(cv);
    } catch (error) {
      rethrowUniqueConflict(error, 'Un CV avec ce CIN existe déjà pour cet utilisateur');
    }
  }

  async remove(id: number, actorId: number): Promise<{ deleted: boolean }> {
    const cv = await this.findOne(id);
    ownerOnly(cv.user.id, actorId);
    await this.cvs.remove(cv);
    return { deleted: true };
  }

  async ensureSeedCv(dto: SeedCvInput): Promise<Cv> {
    const existing = await this.cvs.findOne({
      where: { user: { id: dto.userId }, cin: dto.cin },
      relations: { user: true, skills: true },
    });
    const { userId, ...data } = dto;
    return existing ?? this.create(data, userId);
  }
}
