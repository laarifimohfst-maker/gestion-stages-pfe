package com.gestionstages.backend.entity;

import com.gestionstages.backend.enums.*;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "internship")
@Getter
@Setter
@NoArgsConstructor
public class Internship extends BaseEntity {
  @OneToOne(optional = false, fetch = FetchType.LAZY)
  @JoinColumn(unique = true)
  private Application application;

  @ManyToOne(optional = false, fetch = FetchType.LAZY)
  private User student;

  @ManyToOne(fetch = FetchType.LAZY)
  private User supervisor;

  @Enumerated(EnumType.STRING)
  @Column(nullable = false, length = 20)
  private InternshipStatus status = InternshipStatus.NOT_STARTED;

  @Column(unique = true)
  private Long activeStudentId;
}
