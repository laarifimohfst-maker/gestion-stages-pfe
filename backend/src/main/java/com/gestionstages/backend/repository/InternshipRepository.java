package com.gestionstages.backend.repository;

import com.gestionstages.backend.entity.Internship;
import com.gestionstages.backend.enums.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

public interface InternshipRepository
    extends JpaRepository<Internship, Long>, JpaSpecificationExecutor<Internship> {
  boolean existsByActiveStudentId(Long id);

  boolean existsByStudentIdAndSupervisorId(Long studentId, Long supervisorId);

  long countByStatus(InternshipStatus status);

  @Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
  @Query("select i from Internship i where i.id=:id")
  java.util.Optional<Internship> lockById(@Param("id") Long id);
}
