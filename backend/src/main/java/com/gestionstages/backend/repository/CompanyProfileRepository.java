package com.gestionstages.backend.repository;

import com.gestionstages.backend.entity.CompanyProfile;
import com.gestionstages.backend.enums.*;
import org.springframework.data.jpa.repository.*;

public interface CompanyProfileRepository
    extends JpaRepository<CompanyProfile, Long>, JpaSpecificationExecutor<CompanyProfile> {
  java.util.Optional<CompanyProfile> findByUserId(Long id);
}
