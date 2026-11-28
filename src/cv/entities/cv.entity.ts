import {
  Column,
  Entity,
  Index,
  JoinTable,
  ManyToMany,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { User } from '../../user/entities/user.entity';
import { Skill } from '../../skill/entities/skill.entity';
@Entity()
@Index(['user', 'cin'], { unique: true })
export class Cv {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column()
  name!: string;

  @Column()
  firstname!: string;

  @Column()
  age!: number;

  @Column()
  cin!: string;

  @Column()
  job!: string;

  @Column({ default: '' })
  path!: string;

  @ManyToOne(() => User, (user) => user.cvs, { nullable: false, onDelete: 'CASCADE' })
  user!: User;

  @ManyToMany(() => Skill, (skill) => skill.cvs)
  @JoinTable()
  skills!: Skill[];
}
