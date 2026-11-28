import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Cv } from './entities/cv.entity';
import { CreateCvDto } from './dto/create-cv.dto';
import { UpdateCvDto } from './dto/update-cv.dto';
import { UserService } from '../user/user.service';
import { SkillService } from '../skill/skill.service';
import { rethrowUniqueConflict } from '../common/repository-errors';
@Injectable()
export class CvService {
  constructor(
    @InjectRepository(Cv) private readonly cvs: Repository<Cv>,
    private readonly users: UserService,
    private readonly skills: SkillService,
  ) {}
  findAll(): Promise<Cv[]> {
    return this.cvs.find({ relations: { user: true, skills: true } });
  }
  async findOne(id: number): Promise<Cv> {
    const cv = await this.cvs.findOne({
      where: { id },
      relations: { user: true, skills: true },
    });
    if (!cv) throw new NotFoundException('CV introuvable');
    return cv;
  }
  async create(dto: CreateCvDto): Promise<Cv> {
    const { userId, skillIds = [], ...data } = dto;
    const user = await this.users.findOne(userId);
    const skills = await this.skills.findByIds(skillIds);
    try {
      return await this.cvs.save(this.cvs.create({ ...data, user, skills }));
    } catch (error) {
      rethrowUniqueConflict(error, 'Un CV avec ce CIN existe déjà pour cet utilisateur');
    }
  }
  async update(id: number, dto: UpdateCvDto): Promise<Cv> {
    const cv = await this.findOne(id);
    const { skillIds, ...data } = dto;
    Object.assign(cv, data);
    if (skillIds !== undefined) cv.skills = await this.skills.findByIds(skillIds);
    try {
      return await this.cvs.save(cv);
    } catch (error) {
      rethrowUniqueConflict(error, 'Un CV avec ce CIN existe déjà pour cet utilisateur');
    }
  }
  async remove(id: number): Promise<{ deleted: boolean }> {
    await this.cvs.remove(await this.findOne(id));
    return { deleted: true };
  }
  async ensureSeedCv(dto: CreateCvDto): Promise<Cv> {
    const existing = await this.cvs.findOne({
      where: { user: { id: dto.userId }, cin: dto.cin },
      relations: { user: true, skills: true },
    });
    return existing ?? this.create(dto);
  }
}
