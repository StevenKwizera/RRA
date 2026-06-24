package rw.gov.rra.taxdashboard.repository;

import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import rw.gov.rra.taxdashboard.entity.UserMessage;

import java.util.List;

@Repository
public interface UserMessageRepository extends JpaRepository<UserMessage, Long> {

    List<UserMessage> findByRecipientIdOrderByCreatedAtDesc(Long recipientId);

    List<UserMessage> findBySenderIdOrderByCreatedAtDesc(Long senderId);

    List<UserMessage> findAllByOrderByCreatedAtDesc();

    long countByRecipientIdAndIsReadFalse(Long recipientId);

    @Query("""
            select m from UserMessage m
            where (m.sender.id = :userA and m.recipient.id = :userB)
               or (m.sender.id = :userB and m.recipient.id = :userA)
            order by m.createdAt asc
            """)
    List<UserMessage> findConversationBetweenUsers(@Param("userA") Long userA, @Param("userB") Long userB);
}
