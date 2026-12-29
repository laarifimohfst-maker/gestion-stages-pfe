package com.gestionstages.backend.entity;

import com.gestionstages.backend.enums.*;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "company_profile")
@Getter
@Setter
@NoArgsConstructor
public class CompanyProfile extends BaseEntity {
  @OneToOne(optional = false, fetch = FetchType.LAZY)
  @JoinColumn(name = "user_id", unique = true)
  private User user;

  private String sector;
  private String website;
  private String address;
}
