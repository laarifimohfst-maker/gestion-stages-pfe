package com.gestionstages.backend.entity;

import com.gestionstages.backend.enums.*;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "internship_offer")
@Getter
@Setter
@NoArgsConstructor
public class InternshipOffer extends BaseEntity {
  @ManyToOne(optional = false, fetch = FetchType.LAZY)
  private User company;

  @Column(nullable = false, length = 160)
  private String title;

  @Column(nullable = false, length = 10000)
  private String description;

  @Column(nullable = false, length = 120)
  private String location;

  @Column(nullable = false, length = 120)
  private String specialization;

  @Column(nullable = false)
  private java.time.LocalDate deadline;

  @Enumerated(EnumType.STRING)
  @Column(nullable = false, length = 20)
  private OfferStatus status = OfferStatus.PENDING;
}
