package com.gestionstages.backend.entity;

import com.gestionstages.backend.enums.*;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "internship_follow_up")
@Getter
@Setter
@NoArgsConstructor
public class InternshipFollowUp extends BaseEntity {
  @ManyToOne(optional = false, fetch = FetchType.LAZY)
  private Internship internship;

  @ManyToOne(optional = false, fetch = FetchType.LAZY)
  private User author;

  @Column(nullable = false, length = 4000)
  private String observation;
}
