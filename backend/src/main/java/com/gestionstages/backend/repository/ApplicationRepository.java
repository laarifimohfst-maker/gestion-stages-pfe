package com.gestionstages.backend.repository;

import com.gestionstages.backend.entity.Application;
import com.gestionstages.backend.enums.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

public interface ApplicationRepository
    extends JpaRepository<Application, Long>, JpaSpecificationExecutor<Application> {
  boolean existsByStudentIdAndOfferId(Long studentId, Long offerId);

  boolean existsByOfferId(Long offerId);

  boolean existsByStudentIdAndOfferCompanyId(Long studentId, Long companyId);

  long countByStatus(ApplicationStatus status);

  @Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
  @Query("select a from Application a where a.id=:id")
  java.util.Optional<Application> lockById(@Param("id") Long id);
}
