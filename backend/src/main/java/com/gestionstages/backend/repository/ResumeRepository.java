package com.gestionstages.backend.repository;

import com.gestionstages.backend.entity.Resume;
import com.gestionstages.backend.enums.*;
import org.springframework.data.jpa.repository.*;

public interface ResumeRepository
    extends JpaRepository<Resume, Long>, JpaSpecificationExecutor<Resume> {
  java.util.Optional<Resume> findByStudentId(Long id);
}
