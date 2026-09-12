/*
 * Click nbfs://nbhost/SystemFileSystem/Templates/Licenses/license-default.txt to change this license
 * Click nbfs://nbhost/SystemFileSystem/Templates/UnitTests/JUnit5TestClass.java to edit this template
 */
package com.mycompany.vibescorecalculator2;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;


/**
 *
 * @author masan
 */
public class vibeScoreCalculatorTest
{
    @Test
    public void testVibeScoreAverage()
    {
        //set up the inputs and the expected outputs//
        int crowdScore = 80;
        int musicScore = 80;
        int atmosScore = 80;
        int expectedOutput = 80;
        
        //calculate by calling / using the method //
        int actualResult = VibeScoreCalculator2.vibeScoreAverage(crowdScore, musicScore, atmosScore);
        
        assertEquals(expectedOutput, actualResult, "The average calculation is incorrect!");
    }
    
}
