import { Entity, Index, JoinColumn, ManyToOne, PrimaryColumn } from "typeorm";
import { Category } from "./Category";
import { User } from "./User";

@Entity("category_organizers")
@Index("IDX_category_organizers_category", ["categoryId"])
export class CategoryOrganizer {
  @PrimaryColumn({ type: "uuid" })
  userId!: string;

  @PrimaryColumn({ type: "uuid" })
  categoryId!: string;

  @ManyToOne(() => User, { nullable: false, onDelete: "CASCADE" })
  @JoinColumn({ name: "userId", foreignKeyConstraintName: "FK_category_organizers_user" })
  user!: User;

  @ManyToOne(() => Category, { nullable: false, onDelete: "CASCADE" })
  @JoinColumn({ name: "categoryId", foreignKeyConstraintName: "FK_category_organizers_category" })
  category!: Category;
}
