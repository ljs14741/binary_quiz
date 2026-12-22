package com.example.quiz.dto;

import java.util.List;

/** 문제 하나. answerIndex 는 1부터 셈 */
public record QuizDTO(String question, List<String> options, Integer answerIndex, String explanation) {
}
