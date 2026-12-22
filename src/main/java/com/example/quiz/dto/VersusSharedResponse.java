package com.example.quiz.dto;

/** 친구가 보낸 문제. 항목 id 두 개와 정답을 드러내지 않는 제목 */
public record VersusSharedResponse(Long firstId, Long secondId, String title) {
}
