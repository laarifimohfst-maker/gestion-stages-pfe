package com.gestionstages.backend.repository;

import com.gestionstages.backend.entity.User;
import com.gestionstages.backend.enums.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

public interface UserRepository extends JpaRepository<User, Long>, JpaSpecificationExecutor<User> {
  java.util.Optional<User> findByEmail(String email);

  boolean existsByRole(Role role);

  long countByRole(Role role);

  @Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
  @Query("select u from User u where u.id=:id")
  java.util.Optional<User> lockById(@Param("id") Long id);
}
