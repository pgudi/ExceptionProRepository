package com.exceptionpro.repository;

import com.exceptionpro.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.Optional;
import java.util.UUID;

public interface UserRepository extends JpaRepository<User, UUID> {

    @Query("SELECT u FROM User u LEFT JOIN FETCH u.individualProfile LEFT JOIN FETCH u.corporateProfile WHERE u.email = :email")
    Optional<User> findByEmailFetchProfiles(@Param("email") String email);

    Optional<User> findByEmail(String email);
}
