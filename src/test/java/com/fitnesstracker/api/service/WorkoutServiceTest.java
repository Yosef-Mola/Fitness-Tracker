package com.fitnesstracker.api.service;

import com.fitnesstracker.api.model.ExerciseTarget;
import com.fitnesstracker.api.repository.ExerciseTargetRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class WorkoutServiceTest {

    private ExerciseTargetRepository exerciseTargetRepository;
    private WorkoutService workoutService;

    @BeforeEach
    void setUp() {
        exerciseTargetRepository = mock(ExerciseTargetRepository.class);
        workoutService = new WorkoutService(null, null, exerciseTargetRepository, null, null);
    }

    @Test
    void createTargetNormalizesNameAndDefaultsBlankMuscleGroup() {
        when(exerciseTargetRepository.findByNameIgnoreCase("Bench Press")).thenReturn(Optional.empty());
        when(exerciseTargetRepository.save(any(ExerciseTarget.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        ExerciseTarget target = workoutService.createTarget("  Bench   Press  ", "  ");

        assertEquals("Bench Press", target.getName());
        assertEquals("Other", target.getMuscleGroup());
        verify(exerciseTargetRepository).findByNameIgnoreCase("Bench Press");
        verify(exerciseTargetRepository).save(target);
    }

    @Test
    void createTargetRejectsBlankName() {
        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> workoutService.createTarget(" \t ", null)
        );

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        assertEquals("Exercise name is required.", exception.getReason());
        verify(exerciseTargetRepository, never()).findByNameIgnoreCase(any());
    }

    @Test
    void createTargetRejectsAnExistingNameRegardlessOfCase() {
        when(exerciseTargetRepository.findByNameIgnoreCase("bench press"))
                .thenReturn(Optional.of(new ExerciseTarget("Bench Press", 3, 8)));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> workoutService.createTarget(" bench   press ", "Chest")
        );

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        assertEquals("An exercise with this name already exists.", exception.getReason());
        verify(exerciseTargetRepository, never()).save(any());
    }
}
