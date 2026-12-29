package com.gestionstages.backend.repository;

import com.gestionstages.backend.entity.StudentProfile;
import com.gestionstages.backend.enums.*;
import org.springframework.data.jpa.repository.*;

public interface StudentProfileRepository
    extends JpaRepository<StudentProfile, Long>, JpaSpecificationExecutor<StudentProfile> {
  java.util.Optional<StudentProfile> findByUserId(Long id);
}
