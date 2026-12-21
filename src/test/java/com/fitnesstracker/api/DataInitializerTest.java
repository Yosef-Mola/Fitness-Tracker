package com.fitnesstracker.api;

import com.fitnesstracker.api.model.ExerciseTarget;
import com.fitnesstracker.api.repository.ExerciseTargetRepository;
import org.junit.jupiter.api.Test;

import java.util.Map;
import java.util.Optional;
import java.util.TreeMap;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class DataInitializerTest {

    @Test
    void insertsMissingBuiltInsOnceAndLeavesExistingExercisesUntouched() throws Exception {
        Map<String, ExerciseTarget> exercises = new TreeMap<>(String.CASE_INSENSITIVE_ORDER);
        ExerciseTarget existing = new ExerciseTarget("Barbell Bench Press", 4, 12);
        existing.setMuscleGroup("Custom group");
        exercises.put(existing.getName(), existing);

        ExerciseTargetRepository repository = mock(ExerciseTargetRepository.class);
        when(repository.findByNameIgnoreCase(anyString()))
                .thenAnswer(invocation -> Optional.ofNullable(exercises.get(invocation.getArgument(0))));
        when(repository.save(any(ExerciseTarget.class))).thenAnswer(invocation -> {
            ExerciseTarget target = invocation.getArgument(0);
            exercises.put(target.getName(), target);
            return target;
        });

        DataInitializer initializer = new DataInitializer(repository);
        initializer.run();
        initializer.run();

        assertEquals(78, exercises.size());
        assertSame(existing, exercises.get("Barbell Bench Press"));
        assertEquals(4, existing.targetSets);
        assertEquals(12, existing.targetReps);
        assertEquals("Custom group", existing.getMuscleGroup());
        assertEquals(3, exercises.get("Bulgarian Split Squat").targetSets);
        assertEquals(10, exercises.get("Bulgarian Split Squat").targetReps);
        assertEquals(3, exercises.get("Pull-ups").targetSets);
        assertEquals(8, exercises.get("Pull-ups").targetReps);
        verify(repository, times(77)).save(any(ExerciseTarget.class));
    }
}
