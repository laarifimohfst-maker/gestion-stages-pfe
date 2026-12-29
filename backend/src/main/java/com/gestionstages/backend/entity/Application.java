package com.gestionstages.backend.entity;

import com.gestionstages.backend.enums.*;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(
    name = "applications",
    uniqueConstraints = @UniqueConstraint(columnNames = {"student_id", "offer_id"}))
@Getter
@Setter
@NoArgsConstructor
public class Application extends BaseEntity {
  @ManyToOne(optional = false, fetch = FetchType.LAZY)
  private User student;

  @ManyToOne(optional = false, fetch = FetchType.LAZY)
  private InternshipOffer offer;

  @Column(length = 4000)
  private String motivation;

  @Enumerated(EnumType.STRING)
  @Column(nullable = false, length = 20)
  private ApplicationStatus status = ApplicationStatus.PENDING;
}
