package com.gestionstages.backend.repository;

import com.gestionstages.backend.entity.SupervisorProfile;
import com.gestionstages.backend.enums.*;
import org.springframework.data.jpa.repository.*;

public interface SupervisorProfileRepository
    extends JpaRepository<SupervisorProfile, Long>, JpaSpecificationExecutor<SupervisorProfile> {
  java.util.Optional<SupervisorProfile> findByUserId(Long id);
}
