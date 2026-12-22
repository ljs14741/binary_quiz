package com.example.quiz.entity;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

/** "둘 중 뭐가 더?" 항목 종류와 질문. 같은 종류끼리만 짝이 됨. 숫자 단위는 js/versus.js 의 format 이 붙임 */
@Getter
@RequiredArgsConstructor
public enum VersusKind {
    YEAR("뭐가 먼저일까?"),
    HEIGHT("뭐가 더 높을까?"),
    WEIGHT("뭐가 더 무거울까?"),
    KCAL("뭐가 열량이 더 높을까?"),
    SPEED("뭐가 더 빠를까?"),
    PEOPLE("뭐가 더 많을까?");

    private final String question;
}
