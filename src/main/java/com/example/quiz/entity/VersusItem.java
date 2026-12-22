package com.example.quiz.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** "둘 중 뭐가 더?" 항목 하나. id 는 카톡으로 보낸 주소에 들어가니 지우거나 다른 항목에 다시 쓰지 않음 */
@Entity
@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Table(name = "versus_item")
public class VersusItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // 표시가 없으면 하이버네이트가 MySQL ENUM 칸을 기대해서 앱이 안 켜짐
    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "kind", nullable = false, length = 10)
    private VersusKind kind;

    @Column(name = "name", nullable = false, length = 40)
    private String name;

    @Column(name = "hint", nullable = false, length = 60)
    private String hint;

    @Column(name = "emoji", nullable = false, length = 16)
    private String emoji;

    // 단위: 연도 / m / kg / kcal / km/h / 만 명
    @Column(name = "amount", nullable = false)
    private Double amount;

    @Column(name = "explanation", nullable = false, length = 200)
    private String explanation;

    @Column(name = "source_url", nullable = false, length = 500)
    private String sourceUrl;
}
