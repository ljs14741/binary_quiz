package com.example.quiz.dto;

import com.example.quiz.entity.VersusKind;

/** 화면으로 내보내는 항목. shareName·josa 는 공유 제목용 ("인터스텔라 관객 수" + "와") */
public record VersusItemResponse(Long id, VersusKind kind, String name, String hint, String emoji,
                                 Double amount, String explanation, String shareName, String josa) {
}
