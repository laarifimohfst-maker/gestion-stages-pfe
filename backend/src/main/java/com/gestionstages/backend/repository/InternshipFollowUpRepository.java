package com.gestionstages.backend.repository;

import com.gestionstages.backend.entity.InternshipFollowUp;
import com.gestionstages.backend.enums.*;
import org.springframework.data.jpa.repository.*;

public interface InternshipFollowUpRepository
    extends JpaRepository<InternshipFollowUp, Long>, JpaSpecificationExecutor<InternshipFollowUp> {
  org.springframework.data.domain.Page<InternshipFollowUp> findByInternshipId(
      Long id, org.springframework.data.domain.Pageable pageable);
}
