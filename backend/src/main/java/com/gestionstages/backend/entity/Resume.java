package com.gestionstages.backend.entity;

import com.gestionstages.backend.enums.*;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "resume")
@Getter
@Setter
@NoArgsConstructor
public class Resume extends BaseEntity {
  @OneToOne(optional = false, fetch = FetchType.LAZY)
  @JoinColumn(unique = true)
  private User student;

  @Column(nullable = false, unique = true)
  private String storageKey;

  @Column(nullable = false)
  private long size;

  @Column(nullable = false)
  private String originalName;
}
